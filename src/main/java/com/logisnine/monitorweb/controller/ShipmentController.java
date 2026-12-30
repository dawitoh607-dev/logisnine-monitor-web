package com.logisnine.monitorweb.controller;

import com.logisnine.monitorweb.domain.ShipmentStatus;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import com.logisnine.monitorweb.dto.ShipmentRegisterForm;
import com.logisnine.monitorweb.service.ShipmentMonitoringService;
import com.logisnine.monitorweb.service.ShipmentService;
import com.logisnine.monitorweb.util.ShipmentTimeUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/shipments")
@RequiredArgsConstructor
public class ShipmentController {

    private final ShipmentService shipmentService;
    private final ShipmentMonitoringService shipmentMonitoringService;

    @GetMapping("/register")
    public String registerForm(Model model) {

        model.addAttribute("shipmentForm", new ShipmentRegisterForm());

        model.addAttribute("rules", shipmentService.findEnabledRules());

        return "shipment/shipment-register";
    }


    @PostMapping("/register")
    public String register(@ModelAttribute("shipmentForm") ShipmentRegisterForm form) {

        Long shipmentId = shipmentService.registerShipment(form);

        return "redirect:/shipments/" + shipmentId;
    }


    @GetMapping("/{shipmentId}")
    public String detail(@PathVariable Long shipmentId, Model model) {

        ShipmentDetailView shipment = shipmentMonitoringService.findDetailById(shipmentId);

        // 운송 상태 코드에 해당하는 화면 표시용 상태명 설정
        shipment.setStatusName(
                ShipmentStatus.displayNameOf(shipment.getStatus())
        );

        // 운송 상태에 따른 소요 시간 계산
        shipment.setElapsedTime(
                ShipmentTimeUtils.calculateElapsedTime(
                        shipment.getStartedAt(),
                        shipment.getEndedAt()
                )
        );

        shipment.setDrivingStatus("주행중");

        model.addAttribute("shipment", shipment);

        return "shipment/detail";
    }

    @GetMapping("/{shipmentId}/edit")
    public String editForm(@PathVariable Long shipmentId, Model model) {

        ShipmentRegisterForm form = shipmentService.getEditForm(shipmentId);

        if (form == null) {
            return "redirect:/shipments";
        }

        if (!shipmentService.isEditable(shipmentId)) {
            return "redirect:/shipments/" + shipmentId;
        }

        model.addAttribute("shipmentForm", form);
        model.addAttribute("rules", shipmentService.findEnabledRules());

        return "shipment/shipment-edit";
    }

    @PostMapping("/{shipmentId}/edit")
    public String edit(@PathVariable Long shipmentId, @ModelAttribute("shipmentForm") ShipmentRegisterForm form) {

        form.setShipmentId(shipmentId);

        shipmentService.updateShipment(form);

        return "redirect:/shipments/" + shipmentId;
    }

    @PostMapping("/{shipmentId}/delete")
    public String delete(@PathVariable Long shipmentId) {

        shipmentService.deleteShipment(shipmentId);

        return "redirect:/shipments";
    }

}