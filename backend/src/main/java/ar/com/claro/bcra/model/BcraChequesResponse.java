package ar.com.claro.bcra.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record BcraChequesResponse(int status, Results results) {
    public record Results(long identificacion, String denominacion, List<Causal> causales) {}

    public record Causal(String causal, List<Entidad> entidades) {}

    public record Entidad(int entidad, List<Cheque> detalle) {}

    public record Cheque(
            long nroCheque,
            LocalDate fechaRechazo,
            BigDecimal monto,
            LocalDate fechaPago,
            LocalDate fechaPagoMulta,
            String estadoMulta,
            Boolean ctaPersonal,
            String denomJuridica,
            Boolean enRevision,
            Boolean procesoJud) {}
}
