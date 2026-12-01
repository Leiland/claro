package ar.com.claro.bcra.service;

import ar.com.claro.bcra.model.BcraDebtResponse;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BcraDeudasService {
    private static final String DEUDAS_PATH =
            "/centraldedeudores/v1.0/Deudas/{identificacion}";
    private static final String DEUDAS_HISTORICAS_PATH =
            "/centraldedeudores/v1.0/Deudas/Historicas/{identificacion}";

    private final RestClient bcraRestClient;

    public BcraDeudasService(@Qualifier("bcraRestClient") RestClient bcraRestClient) {
        this.bcraRestClient = bcraRestClient;
    }

    public BcraDebtResponse consultar(String identificacion) {
        return consultar(DEUDAS_PATH, identificacion);
    }

    public BcraDebtResponse consultarHistoricas(String identificacion) {
        return consultar(DEUDAS_HISTORICAS_PATH, identificacion);
    }

    private BcraDebtResponse consultar(String path, String identificacion) {
        if (identificacion == null || !identificacion.matches("\\d{11}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La identificación debe tener 11 dígitos.");
        }

        try {
            BcraDebtResponse response = bcraRestClient.get()
                    .uri(path, identificacion)
                    .retrieve()
                    .body(BcraDebtResponse.class);

            if (response == null || response.results() == null || response.results().periodos() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY, "El BCRA devolvió una respuesta de deudas incompleta.");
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
