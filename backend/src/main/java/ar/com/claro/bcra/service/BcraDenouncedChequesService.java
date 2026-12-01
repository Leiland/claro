package ar.com.claro.bcra.service;

import ar.com.claro.bcra.model.BcraChequeEntityResponse;
import ar.com.claro.bcra.model.BcraDenouncedChequeResponse;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BcraDenouncedChequesService {
    private static final String ENTITIES_PATH = "/cheques/v1.0/entidades";
    private static final String DENOUNCED_CHEQUE_PATH =
            "/cheques/v1.0/denunciados/{codigoEntidad}/{numeroCheque}";

    private final RestClient bcraRestClient;

    public BcraDenouncedChequesService(@Qualifier("bcraRestClient") RestClient bcraRestClient) {
        this.bcraRestClient = bcraRestClient;
    }

    public BcraChequeEntityResponse consultarEntidades() {
        try {
            BcraChequeEntityResponse response = bcraRestClient.get()
                    .uri(ENTITIES_PATH)
                    .retrieve()
                    .body(BcraChequeEntityResponse.class);

            if (response == null || response.results() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY, "El BCRA devolvió un catálogo de entidades vacío.");
            }

            return response;
        } catch (RestClientResponseException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "El BCRA respondió con HTTP " + exception.getStatusCode().value() + ".",
                    exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "No se pudo conectar con el servicio del BCRA.", exception);
        }
    }

    public BcraDenouncedChequeResponse consultarCheque(int codigoEntidad, long numeroCheque) {
        if (codigoEntidad <= 0 || numeroCheque <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La entidad y el número de cheque deben ser positivos.");
        }

        try {
            BcraDenouncedChequeResponse response = bcraRestClient.get()
                    .uri(DENOUNCED_CHEQUE_PATH, codigoEntidad, numeroCheque)
                    .retrieve()
                    .body(BcraDenouncedChequeResponse.class);

            if (response == null || response.results() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY, "El BCRA devolvió una respuesta de cheque sin resultados.");
            }

            return response;
        } catch (HttpClientErrorException.NotFound exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "No se encontró un cheque denunciado para esos datos.", exception);
        } catch (RestClientResponseException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "El BCRA respondió con HTTP " + exception.getStatusCode().value() + ".",
                    exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "No se pudo conectar con el servicio del BCRA.", exception);
        }
    }
}
