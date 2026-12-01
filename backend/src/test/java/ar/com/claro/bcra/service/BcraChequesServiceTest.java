package ar.com.claro.bcra.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class BcraChequesServiceTest {
    @Test
    void parsesRejectedChequeDetailsFromBcraResponse() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BcraChequesService service = new BcraChequesService(
                builder.baseUrl("https://api.bcra.gob.ar").build());

        server.expect(requestTo(
                        "https://api.bcra.gob.ar/centraldedeudores/v1.0/Deudas/ChequesRechazados/20123456786"))
                .andRespond(withSuccess("""
                        {
                          "status": 200,
                          "results": {
                            "identificacion": 20123456786,
                            "denominacion": "Empresa de prueba",
                            "causales": [{
                              "causal": "SIN FONDOS",
                              "entidades": [{
                                "entidad": 12,
                                "detalle": [{
                                  "nroCheque": 75,
                                  "fechaRechazo": "2026-03-16",
                                  "monto": 1234.50,
                                  "fechaPago": null,
                                  "fechaPagoMulta": null,
                                  "estadoMulta": null,
                                  "ctaPersonal": false,
                                  "denomJuridica": null,
                                  "enRevision": false,
                                  "procesoJud": false
                                }]
                              }]
                            }]
                          }
                        }
                        """, MediaType.APPLICATION_JSON));

        var response = service.consultar("20123456786");

        assertEquals(200, response.status());
        assertEquals("Empresa de prueba", response.results().denominacion());
        assertEquals("SIN FONDOS", response.results().causales().getFirst().causal());
        assertEquals(75, response.results().causales().getFirst()
                .entidades().getFirst().detalle().getFirst().nroCheque());
        assertEquals("1234.50", response.results().causales().getFirst()
                .entidades().getFirst().detalle().getFirst().monto().toPlainString());

        server.verify();
    }

    @Test
    void rejectsIdentifiersThatAreNotElevenDigits() {
        BcraChequesService service = new BcraChequesService(RestClient.builder().build());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.consultar("1234"));

        assertEquals(400, exception.getStatusCode().value());
    }
}
