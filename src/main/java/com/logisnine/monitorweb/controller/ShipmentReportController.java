package com.logisnine.monitorweb.controller;

import com.logisnine.monitorweb.dto.ShipmentReportView;
import com.logisnine.monitorweb.service.ShipmentReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/shipments")
@RequiredArgsConstructor
public class ShipmentReportController {

    private final ShipmentReportService shipmentReportService;


    /**
     * 운송 리포트 화면 조회.
     * <p>
     * 완료되지 않은 운송은 리포트를 제공하지 않고
     * 기존 운송 상세 화면으로 이동시킨다.
     */
    @GetMapping("/{shipmentId}/report")
    public String report(@PathVariable Long shipmentId, Model model) {

        // 리포트 조회 가능 여부 확인
        if (!shipmentReportService.isReportAvailable(shipmentId)) {

            return "redirect:/shipments/" + shipmentId;
        }

        // 리포트 출력 데이터 조회
        ShipmentReportView report = shipmentReportService.findReportById(shipmentId);

        model.addAttribute("report", report);

        return "shipment/report";
    }
}