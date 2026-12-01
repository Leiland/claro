package ar.com.claro.bcra.model;

import java.util.List;

public record BcraChequeEntityResponse(int status, List<Entity> results) {
    public record Entity(int codigoEntidad, String denominacion) {}
}
