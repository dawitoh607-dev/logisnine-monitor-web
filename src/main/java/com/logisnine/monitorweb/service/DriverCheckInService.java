package com.logisnine.monitorweb.service;

import com.logisnine.monitorweb.dto.DriverCheckInConfirmForm;
import com.logisnine.monitorweb.dto.DriverCheckInForm;
import com.logisnine.monitorweb.dto.DriverShipmentCandidateView;
import com.logisnine.monitorweb.mapper.GatewayMapper;
import com.logisnine.monitorweb.mapper.ShipmentMapper;
import com.logisnine.monitorweb.util.VehicleNumberUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DriverCheckInService {

    private final ShipmentMapper shipmentMapper;
    private final GatewayMapper gatewayMapper;


    public List<DriverShipmentCandidateView> findCandidates(DriverCheckInForm form) {

        String gatewayId = normalizeGatewayId(form.getGatewayId());

        // 운송 등록 시 적용한 차량번호 정규화 기준과 일치시킨다.
        String vehicleNumber = VehicleNumberUtils.normalize(form.getVehicleNumber());


        validateGateway(gatewayId);


        if (vehicleNumber == null || vehicleNumber.isBlank()) {

            throw new IllegalArgumentException("차량번호를 입력해 주세요.");
        }


        return shipmentMapper.findDriverShipmentCandidates(vehicleNumber);
    }


    @Transactional
    public Long confirm(DriverCheckInConfirmForm form) {

        String gatewayId = normalizeGatewayId(form.getGatewayId());

        // QR 체크인 확정 시 차량번호를 다시 정규화한다.
        String vehicleNumber = VehicleNumberUtils.normalize(form.getVehicleNumber());


        /*
         * Gateway 다시 검증
         *
         * 검색 후 확인창을 띄운 사이에도
         * 다른 곳에서 Gateway가 사용될 수 있으므로
         * 반드시 최종 순간에 다시 확인.
         */
        validateGateway(gatewayId);


        /*
         * shipment 최종 연결
         *
         * shipmentId뿐만 아니라
         * vehicleNumber / READY / gateway_id IS NULL까지
         * SQL에서 다시 검증한다.
         */
        int updated = shipmentMapper.bindGatewayToShipment(form.getShipmentId(), gatewayId, vehicleNumber, form.getDriverName(), form.getDriverPhone());


        if (updated == 0) {

            throw new IllegalStateException("선택한 운송이 이미 연결되었거나 " + "더 이상 연결할 수 없는 상태입니다.");
        }

        // 운송에 연결한 Gateway의 할당 이력을 등록한다.
        gatewayMapper.insertDeviceAssignment(form.getShipmentId(), gatewayId);

        return form.getShipmentId();
    }


    private void validateGateway(String gatewayId) {

        if (gatewayId == null || gatewayId.isBlank()) {

            throw new IllegalArgumentException("Gateway 정보가 없습니다.");
        }


        if (!gatewayMapper.existsUsableGateway(gatewayId)) {

            throw new IllegalStateException("등록되지 않았거나 사용할 수 없는 Gateway입니다.");
        }


        if (gatewayMapper.existsActiveAssignment(gatewayId)) {

            throw new IllegalStateException("이미 다른 운송에 연결된 Gateway입니다.");
        }
    }

    private String normalizeGatewayId(String gatewayId) {

        if (gatewayId == null) {
            return null;
        }

        return gatewayId.trim();
    }
}