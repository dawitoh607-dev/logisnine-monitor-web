package com.logisnine.monitorweb.controller;

import com.logisnine.monitorweb.dto.DashboardEventView;
import com.logisnine.monitorweb.dto.DashboardRefreshResponse;
import com.logisnine.monitorweb.dto.MapAlertView;
import com.logisnine.monitorweb.dto.ReadingChartView;
import com.logisnine.monitorweb.dto.RoutePointView;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import com.logisnine.monitorweb.dto.ShipmentListView;
import com.logisnine.monitorweb.dto.ShipmentRegisterForm;
import com.logisnine.monitorweb.dto.ShipmentReportView;
import com.logisnine.monitorweb.service.ShipmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Controller
@RequestMapping("/shipments")
@RequiredArgsConstructor
public class ShipmentController {

    private final ShipmentService shipmentService;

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


    @GetMapping
    public String list(@RequestParam(defaultValue = "ALL") String status, Model model) {


        DashboardRefreshResponse dashboard = shipmentService.findDashboardRefresh(status);

        model.addAttribute("dashboardShipments", dashboard.getDashboardShipments());
        model.addAttribute("recentEvents", dashboard.getRecentEvents());
        model.addAttribute("shipments", dashboard.getShipments());
        model.addAttribute("selectedStatus", status);
        model.addAttribute("totalCount", dashboard.getTotalCount());
        model.addAttribute("readyCount", dashboard.getReadyCount());
        model.addAttribute("inProgressCount", dashboard.getInProgressCount());
        model.addAttribute("completedCount", dashboard.getCompletedCount());
        model.addAttribute("temperatureAlertCount", dashboard.getTemperatureAlertCount());

        return "shipment/list";
    }

    @GetMapping("/dashboard-refresh")
    @ResponseBody
    public DashboardRefreshResponse dashboardRefresh(@RequestParam(defaultValue = "ALL") String status) {

        return shipmentService.findDashboardRefresh(status);
    }

    @GetMapping("/{shipmentId}/map-alerts")
    @ResponseBody
    public List<MapAlertView> mapAlerts(@PathVariable Long shipmentId) {

        return shipmentService.findMapAlerts(shipmentId);
    }

    @GetMapping("/{shipmentId}/route")
    @ResponseBody
    public List<RoutePointView> route(@PathVariable Long shipmentId) {

        return shipmentService.findRoutePoints(shipmentId);
    }

    @GetMapping("/{shipmentId}/readings")
    @ResponseBody
    public List<ReadingChartView> readings(@PathVariable Long shipmentId, @RequestParam String loggerId) {

        return shipmentService.findReadingsForChart(shipmentId, loggerId);
    }

    @GetMapping("/{shipmentId}/readings/recent")
    @ResponseBody
    public List<ReadingChartView> recentReadings(@PathVariable Long shipmentId, @RequestParam String loggerId) {

        return shipmentService.findRecentReadingsForChart(shipmentId, loggerId);
    }

    @GetMapping("/{shipmentId}")
    public String detail(@PathVariable Long shipmentId, Model model) {

        ShipmentDetailView shipment = shipmentService.findDetailById(shipmentId);

        // 화면 표시용 상태명
        shipment.setStatusName(switch (shipment.getStatus()) {
            case "READY" -> "운송대기";
            case "IN_PROGRESS" -> "운송중";
            case "COMPLETED" -> "운송완료";
            default -> shipment.getStatus();
        });

        shipment.setElapsedTime(calculateElapsedTime(shipment.getStartedAt(), shipment.getEndedAt()));

        shipment.setDrivingStatus("주행중");

        model.addAttribute("shipment", shipment);

        return "shipment/detail";
    }

    private String calculateElapsedTime(LocalDateTime startedAt, LocalDateTime endedAt) {

        if (startedAt == null) {
            return "-";
        }

        LocalDateTime targetTime = endedAt != null ? endedAt : LocalDateTime.now();

        Duration duration = Duration.between(startedAt, targetTime);

        long hours = duration.toHours();
        long minutes = duration.toMinutesPart();

        return hours + "시간 " + minutes + "분";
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

    @GetMapping("/{shipmentId}/report")
    public String report(@PathVariable Long shipmentId, Model model) {

        if (!shipmentService.isReportAvailable(shipmentId)) {
            return "redirect:/shipments/" + shipmentId;
        }

        ShipmentReportView report = shipmentService.findReportById(shipmentId);

        model.addAttribute("report", report);

        return "shipment/report";
    }
}