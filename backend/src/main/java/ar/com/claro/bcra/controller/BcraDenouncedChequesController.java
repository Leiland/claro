package ar.com.claro.bcra.controller;

import ar.com.claro.bcra.model.BcraChequeEntityResponse;
import ar.com.claro.bcra.model.BcraDenouncedChequeResponse;
import ar.com.claro.bcra.service.BcraDenouncedChequesService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cheques/denunciados")
public class BcraDenouncedChequesController {
    private final BcraDenouncedChequesService service;

    public BcraDenouncedChequesController(BcraDenouncedChequesService service) {
        this.service = service;
    }

    @GetMapping("/entidades")
    public BcraChequeEntityResponse consultarEntidades() {
        return service.consultarEntidades();
    }

    @GetMapping("/{codigoEntidad}/{numeroCheque}")
    public BcraDenouncedChequeResponse consultarCheque(
            @PathVariable int codigoEntidad,
            @PathVariable long numeroCheque) {
        return service.consultarCheque(codigoEntidad, numeroCheque);
    }
}
