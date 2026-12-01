package ar.com.claro.bcra.service;

import ar.com.claro.bcra.model.BcraChequesResponse;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BcraChequesService {
    private static final String CHEQUES_PATH =
            "/centraldedeudores/v1.0/Deudas/ChequesRechazados/{identificacion}";

    private final RestClient bcraRestClient;

    public BcraChequesService(@Qualifier("bcraRestClient") RestClient bcraRestClient) {
        this.bcraRestClient = bcraRestClient;
    }

    public BcraChequesResponse consultar(String identificacion) {
        if (identificacion == null || !identificacion.matches("\\d{11}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La identificación debe tener 11 dígitos.");
        }

        try {
            BcraChequesResponse response = bcraRestClient.get()
                    .uri(CHEQUES_PATH, identificacion)
                    .retrieve()
                    .body(BcraChequesResponse.class);

            if (response == null || response.results() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY, "El BCRA devolvió una respuesta sin resultados.");
            }

            return response;
        } catch (HttpClientErrorException.NotFound exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "El BCRA no devolvió resultados para esta identificación.", exception);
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
