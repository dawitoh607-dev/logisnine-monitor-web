package com.logisnine.monitorweb.service;

import com.logisnine.monitorweb.domain.ShipmentStatus;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import com.logisnine.monitorweb.dto.ShipmentReportSensorSummaryView;
import com.logisnine.monitorweb.dto.ShipmentReportView;
import com.logisnine.monitorweb.mapper.ReadingMapper;
import com.logisnine.monitorweb.mapper.ShipmentMapper;
import com.logisnine.monitorweb.util.ShipmentTimeUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;

@Service
@RequiredArgsConstructor
public class ShipmentReportService {

    private final ShipmentMapper shipmentMapper;
    private final ReadingMapper readingMapper;
    private final ShipmentMonitoringService shipmentMonitoringService;


    /**
     * 완료된 운송에 대해서만 리포트 조회를 허용한다.
     */
    public boolean isReportAvailable(Long shipmentId) {

        String status = shipmentMapper.findShipmentStatus(shipmentId);

        return ShipmentStatus.COMPLETED.matches(status);
    }


    /**
     * 운송 리포트에 필요한 데이터를 조회하고 구성한다.
     * <p>
     * 운송 기본 정보, 센서 측정값 통계,
     * 이벤트 발생 이력 및 운송 소요 시간을 포함한다.
     */
    public ShipmentReportView findReportById(Long shipmentId) {

        // 운송 기본 정보 및 센서 관제 정보 조회
        ShipmentDetailView shipment = shipmentMonitoringService.findDetailById(shipmentId);

        // 완료된 운송에 대해서만 리포트 생성을 허용한다.
        if (!ShipmentStatus.COMPLETED.matches(shipment.getStatus())) {

            throw new IllegalStateException("완료된 운송만 리포트를 확인할 수 있습니다.");
        }

        // 운송 소요 시간 계산에 필요한 시작 및 종료 시간 확인
        if (shipment.getStartedAt() == null || shipment.getEndedAt() == null) {

            throw new IllegalStateException("운송 시작/종료 시간이 없습니다.");
        }

        // 운송 전반에 걸친 센서 측정값 통계 조회
        ShipmentReportSensorSummaryView sensorSummary = readingMapper.findReportSensorSummary(shipmentId);

        // 리포트에서는 이벤트를 발생 시간 오름차순으로 표시한다.
        if (shipment.getAlerts() != null) {

            shipment.getAlerts().sort(Comparator.comparing(ShipmentDetailView.AlertView::getOccurredAt, Comparator.nullsLast(Comparator.naturalOrder())));
        }

        // 운송 상세 화면과 동일한 기준으로 소요 시간을 계산한다.
        String elapsedTime = ShipmentTimeUtils.calculateElapsedTime(
                        shipment.getStartedAt(),
                        shipment.getEndedAt()
                );

        // 리포트 화면에 전달할 데이터 구성
        return ShipmentReportView.builder().shipment(shipment).sensorSummary(sensorSummary).elapsedTime(elapsedTime).build();
    }
}