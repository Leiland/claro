package ar.com.claro.bcra.controller;

import ar.com.claro.bcra.model.BcraChequesResponse;
import ar.com.claro.bcra.service.BcraChequesService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cheques")
public class BcraChequesController {
    private final BcraChequesService bcraChequesService;

    public BcraChequesController(BcraChequesService bcraChequesService) {
        this.bcraChequesService = bcraChequesService;
    }

    @GetMapping("/{identificacion}")
    public BcraChequesResponse consultar(@PathVariable String identificacion) {
        return bcraChequesService.consultar(identificacion);
    }
}
