package ar.com.claro.bcra.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class BcraDeudasServiceTest {
    @Test
    void parsesCurrentDebtAndAdditionalReportingFields() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.bcra.gob.ar");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BcraDeudasService service = new BcraDeudasService(builder.build());

        server.expect(requestTo("https://api.bcra.gob.ar/centraldedeudores/v1.0/Deudas/20123456786"))
                .andRespond(withSuccess("""
                        {
                          "status": 200,
                          "results": {
                            "identificacion": 20123456786,
                            "denominacion": "Empresa de prueba",
                            "periodos": [{
                              "periodo": "202609",
                              "entidades": [{
                                "entidad": "BANCO DE PRUEBA",
                                "situacion": 1,
                                "fechaSit1": "2026-08-30",
                                "monto": 1234.50,
                                "diasAtrasoPago": 0,
                                "refinanciaciones": false,
                                "recategorizacionOblig": false,
                                "situacionJuridica": false,
                                "irrecDisposicionTecnica": false,
                                "enRevision": false,
                                "procesoJud": false
                              }]
                            }]
                          }
                        }
                        """, MediaType.APPLICATION_JSON));

        var response = service.consultar("20123456786");
        var entity = response.results().periodos().getFirst().entidades().getFirst();

        assertEquals(200, response.status());
        assertEquals("Empresa de prueba", response.results().denominacion());
        assertEquals("202609", response.results().periodos().getFirst().periodo());
        assertEquals(new BigDecimal("1234.50"), entity.monto());
        assertEquals(0, entity.diasAtrasoPago());
        assertEquals(false, entity.procesoJud());
        server.verify();
    }

    @Test
    void parsesHistoricalPeriodsWhenCurrentOnlyFieldsAreAbsent() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.bcra.gob.ar");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BcraDeudasService service = new BcraDeudasService(builder.build());

        server.expect(requestTo(
                        "https://api.bcra.gob.ar/centraldedeudores/v1.0/Deudas/Historicas/20123456786"))
                .andRespond(withSuccess("""
                        {
                          "status": 200,
                          "results": {
                            "identificacion": 20123456786,
                            "denominacion": "Empresa de prueba",
                            "periodos": [
                              {
                                "periodo": "202609",
                                "entidades": [{
                                  "entidad": "BANCO DE PRUEBA",
                                  "situacion": 1,
                                  "monto": 1234.50,
                                  "enRevision": false,
                                  "procesoJud": false
                                }]
                              },
                              {
                                "periodo": "202608",
                                "entidades": [{
                                  "entidad": "BANCO DE PRUEBA",
                                  "situacion": 2,
                                  "monto": 2500.00
                                }]
                              }
                            ]
                          }
                        }
                        """, MediaType.APPLICATION_JSON));

        var response = service.consultarHistoricas("20123456786");
        var latestEntity = response.results().periodos().getFirst().entidades().getFirst();

        assertEquals(2, response.results().periodos().size());
        assertEquals("202608", response.results().periodos().get(1).periodo());
        assertEquals(new BigDecimal("1234.50"), latestEntity.monto());
        assertEquals(null, latestEntity.diasAtrasoPago());
        assertEquals(false, latestEntity.procesoJud());
        server.verify();
    }

    @Test
    void rejectsIdentifiersThatAreNotElevenDigitsWithoutCallingBcra() {
        BcraDeudasService service = new BcraDeudasService(RestClient.builder().build());

        ResponseStatusException exception =
                assertThrows(ResponseStatusException.class, () -> service.consultarHistoricas("1"));

        assertEquals(400, exception.getStatusCode().value());
    }
}
