package ar.com.claro.bcra.controller;

import ar.com.claro.bcra.model.BcraDebtResponse;
import ar.com.claro.bcra.service.BcraDeudasService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/deudas")
public class BcraDeudasController {
    private final BcraDeudasService service;

    public BcraDeudasController(BcraDeudasService service) {
        this.service = service;
    }

    @GetMapping("/{identificacion}")
    public BcraDebtResponse consultar(@PathVariable String identificacion) {
        return service.consultar(identificacion);
    }

    @GetMapping("/historicas/{identificacion}")
    public BcraDebtResponse consultarHistoricas(@PathVariable String identificacion) {
        return service.consultarHistoricas(identificacion);
    }
}
