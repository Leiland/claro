package ar.com.claro.bcra.model;

import java.time.LocalDate;
import java.util.List;

public record BcraDenouncedChequeResponse(int status, Cheque results) {
    public record Cheque(
            long numeroCheque,
            boolean denunciado,
            LocalDate fechaProcesamiento,
            String denominacionEntidad,
            List<Detail> detalles) {}

    public record Detail(int sucursal, String numeroCuenta, String causal) {}
}
