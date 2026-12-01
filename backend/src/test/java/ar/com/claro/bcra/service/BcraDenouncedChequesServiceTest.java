package ar.com.claro.bcra.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class BcraDenouncedChequesServiceTest {
    @Test
    void parsesEntityCatalogFromBcraResponse() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BcraDenouncedChequesService service = new BcraDenouncedChequesService(
                builder.baseUrl("https://api.bcra.gob.ar").build());

        server.expect(requestTo("https://api.bcra.gob.ar/cheques/v1.0/entidades"))
                .andRespond(withSuccess("""
                        {
                          "status": 200,
                          "results": [{
                            "codigoEntidad": 17,
                            "denominacion": "BANCO BBVA ARGENTINA S.A."
                          }]
                        }
                        """, MediaType.APPLICATION_JSON));

        var response = service.consultarEntidades();

        assertEquals(17, response.results().getFirst().codigoEntidad());
        assertEquals("BANCO BBVA ARGENTINA S.A.", response.results().getFirst().denominacion());
        server.verify();
    }

    @Test
    void parsesDenouncedChequeAndPreservesAccountNumber() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BcraDenouncedChequesService service = new BcraDenouncedChequesService(
                builder.baseUrl("https://api.bcra.gob.ar").build());

        server.expect(requestTo("https://api.bcra.gob.ar/cheques/v1.0/denunciados/17/123456"))
                .andRespond(withSuccess("""
                        {
                          "status": 200,
                          "results": {
                            "numeroCheque": 123456,
                            "denunciado": true,
                            "fechaProcesamiento": "2026-11-27",
                            "denominacionEntidad": "BANCO BBVA ARGENTINA S.A.",
                            "detalles": [{
                              "sucursal": 42,
                              "numeroCuenta": 987654321012,
                              "causal": "EXTRAVÍO"
                            }]
                          }
                        }
                        """, MediaType.APPLICATION_JSON));

        var response = service.consultarCheque(17, 123456);

        assertEquals("BANCO BBVA ARGENTINA S.A.", response.results().denominacionEntidad());
        assertEquals("2026-11-27", response.results().fechaProcesamiento().toString());
        assertEquals("987654321012", response.results().detalles().getFirst().numeroCuenta());
        server.verify();
    }

    @Test
    void reportsWhenBcraDoesNotFindTheDenouncedCheque() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BcraDenouncedChequesService service = new BcraDenouncedChequesService(
                builder.baseUrl("https://api.bcra.gob.ar").build());
        server.expect(requestTo("https://api.bcra.gob.ar/cheques/v1.0/denunciados/17/123456"))
                .andRespond(withStatus(HttpStatus.NOT_FOUND));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.consultarCheque(17, 123456));

        assertEquals(404, exception.getStatusCode().value());
        server.verify();
    }

    @Test
    void rejectsNonPositiveEntityOrChequeNumbers() {
        BcraDenouncedChequesService service = new BcraDenouncedChequesService(RestClient.builder().build());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.consultarCheque(0, 123456));

        assertEquals(400, exception.getStatusCode().value());
    }
}
