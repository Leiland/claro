package ar.com.claro.bcra.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record BcraDebtResponse(int status, Results results) {
    public record Results(long identificacion, String denominacion, List<Period> periodos) {}

    public record Period(String periodo, List<Entity> entidades) {}

    public record Entity(
            String entidad,
            int situacion,
            LocalDate fechaSit1,
            BigDecimal monto,
            Integer diasAtrasoPago,
            Boolean refinanciaciones,
            Boolean recategorizacionOblig,
            Boolean situacionJuridica,
            Boolean irrecDisposicionTecnica,
            Boolean enRevision,
            Boolean procesoJud) {}
}
