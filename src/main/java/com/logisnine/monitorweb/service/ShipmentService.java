package com.logisnine.monitorweb.service;

import com.logisnine.monitorweb.domain.ShipmentStatus;
import com.logisnine.monitorweb.dto.JudgementRuleView;
import com.logisnine.monitorweb.dto.ShipmentRegisterForm;
import com.logisnine.monitorweb.mapper.AlertMapper;
import com.logisnine.monitorweb.mapper.GatewayMapper;
import com.logisnine.monitorweb.mapper.JudgementRuleMapper;
import com.logisnine.monitorweb.mapper.ShipmentMapper;
import com.logisnine.monitorweb.util.VehicleNumberUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ShipmentService {

    private final ShipmentMapper shipmentMapper;
    private final AlertMapper alertMapper;
    private final GatewayMapper gatewayMapper;
    private final JudgementRuleMapper judgementRuleMapper;

    @Transactional
    public Long registerShipment(ShipmentRegisterForm form) {

        // 차량번호 검색 및 비교 기준 통일
        form.setVehicleNumber(
                VehicleNumberUtils.normalize(form.getVehicleNumber())
        );

        shipmentMapper.insertShipment(form);

        return form.getShipmentId();
    }

    /**
     * 운송 등록 및 수정 화면에서 사용할 판정 기준 목록을 조회한다.
     */
    public List<JudgementRuleView> findEnabledRules() {

        return judgementRuleMapper.findEnabledRules();
    }

    @Transactional
    public void updateShipment(ShipmentRegisterForm form) {

        Long shipmentId = form.getShipmentId();

        // 운송 대기 상태에서만 수정을 허용한다.
        if (!isEditable(shipmentId)) {

            throw new IllegalStateException("운송 대기 상태에서만 수정할 수 있습니다.");
        }

        // 수정된 차량번호 입력 형식 정규화
        form.setVehicleNumber(VehicleNumberUtils.normalize(form.getVehicleNumber()));

        int updated = shipmentMapper.updateShipment(form);

        if (updated == 0) {
            throw new IllegalStateException("운송정보를 수정할 수 없습니다.");
        }
    }

    public ShipmentRegisterForm getEditForm(Long shipmentId) {

        return shipmentMapper.findEditForm(shipmentId);
    }

    @Transactional
    public void deleteShipment(Long shipmentId) {

        String status = shipmentMapper.findShipmentStatus(shipmentId);

        if (!ShipmentStatus.READY.matches(status)) {
            throw new IllegalStateException("운송 대기 상태에서만 삭제할 수 있습니다.");
        }

        // 해당 운송에서 발생한 이벤트 삭제
        alertMapper.deleteAlerts(shipmentId);

        gatewayMapper.deleteAssignments(shipmentId);

        int deleted = shipmentMapper.deleteShipment(shipmentId);

        if (deleted == 0) {
            throw new IllegalStateException("운송정보를 삭제할 수 없습니다.");
        }
    }

    /**
     * 운송 정보의 수정 가능 여부를 확인한다.
     */
    public boolean isEditable(Long shipmentId) {

        String status = shipmentMapper.findShipmentStatus(shipmentId);

        return ShipmentStatus.READY.matches(status);
    }
}