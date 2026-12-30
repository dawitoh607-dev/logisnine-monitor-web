package com.logisnine.monitorweb.service;

import com.logisnine.monitorweb.domain.AlertType;
import com.logisnine.monitorweb.domain.ReceiveStatus;
import com.logisnine.monitorweb.dto.LatestReadingView;
import com.logisnine.monitorweb.dto.MapAlertView;
import com.logisnine.monitorweb.dto.ReadingChartView;
import com.logisnine.monitorweb.dto.RoutePointView;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import com.logisnine.monitorweb.mapper.AlertMapper;
import com.logisnine.monitorweb.mapper.ReadingMapper;
import com.logisnine.monitorweb.mapper.ShipmentMapper;
import com.logisnine.monitorweb.util.ShipmentTimeUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShipmentMonitoringService {

    private final ShipmentMapper shipmentMapper;
    private final ReadingMapper readingMapper;
    private final AlertMapper alertMapper;

    // 센서 데이터 수신 지연 판단 기준
    private static final long RECEIVE_DELAY_MINUTES = 10;

    // 센서 데이터 수신 끊김 판단 기준
    private static final long RECEIVE_DISCONNECTED_MINUTES = 30;


    /**
     * 운송 상세 정보를 조회한다.
     * <p>
     * 운송 기본 정보, 로거별 최신 센서 데이터,
     * 이벤트 목록 및 이벤트 발생 건수를 구성한다.
     */
    public ShipmentDetailView findDetailById(Long shipmentId) {

        ShipmentDetailView shipment = findRequiredShipment(shipmentId);

        // 운송 시작 이후에만 최신 센서 데이터를 조회한다.
        if (shipment.getStartedAt() != null) {

            List<LatestReadingView> latestReadings = readingMapper.findLatestReadings(shipmentId);

            applyReceiveStatus(latestReadings);

            shipment.setLatestReadings(latestReadings);

        } else {

            shipment.setLatestReadings(List.of());
        }

        // 해당 운송에서 발생한 이벤트 조회
        List<ShipmentDetailView.AlertView> alerts = alertMapper.findAlertsByShipmentId(shipmentId);

        shipment.setAlerts(alerts);

        // 온도 상한 및 하한 이탈 건수 집계
        int tempDeviationCount = (int) alerts.stream()
                .filter(alert -> AlertType.isTemperatureAlert(alert.getType()))
                .count();

        // 충격 발생 건수 집계
        int shockCount = (int) alerts.stream()
                .filter(alert -> AlertType.SHOCK.matches(alert.getType()))
                .count();

        shipment.setTempDeviationCount(tempDeviationCount);
        shipment.setShockCount(shockCount);

        return shipment;
    }


    /**
     * 운송 및 로거별 온습도 그래프 데이터를 조회한다.
     */
    public List<ReadingChartView> findReadingsForChart(Long shipmentId, String loggerId) {

        ShipmentDetailView shipment = findRequiredShipment(shipmentId);

        // 운송이 시작되지 않은 경우 그래프를 표시하지 않는다.
        if (shipment.getStartedAt() == null) {

            return List.of();
        }

        return readingMapper.findReadingsForChart(shipmentId, loggerId);
    }


    /**
     * 대시보드 미니 차트에 표시할 최근 온도 데이터를 조회한다.
     */
    public List<ReadingChartView> findRecentReadingsForChart(Long shipmentId, String loggerId) {

        if (loggerId == null || loggerId.isBlank()) {
            return List.of();
        }

        return readingMapper.findRecentReadingsForChart(shipmentId, loggerId);
    }


    /**
     * 해당 운송의 실제 운행 경로를 조회한다.
     */
    public List<RoutePointView> findRoutePoints(Long shipmentId) {

        ShipmentDetailView shipment = findRequiredShipment(shipmentId);

        // 운송 시작 전에는 운행 경로를 표시하지 않는다.
        if (shipment.getStartedAt() == null) {

            return List.of();
        }

        return readingMapper.findRoutePoints(shipmentId);
    }


    /**
     * 지도에 표시할 이벤트 및 발생 위치를 조회한다.
     */
    public List<MapAlertView> findMapAlerts(Long shipmentId) {

        return alertMapper.findMapAlerts(shipmentId);
    }


    /**
     * 로거별 최종 수신 시간을 기준으로 현재 수신 상태를 판단한다.
     *
     * 수신 시간 없음 : 확인 불가
     * 10분 이하     : 정상
     * 10분 초과     : 수신 지연
     * 30분 초과     : 수신 끊김
     *
     * 판단 기준은 기존 코드와 동일하게 분 단위로 계산한다.
     */
    private void applyReceiveStatus(List<LatestReadingView> readings) {

        if (readings == null) {
            return;
        }

        // 프로젝트 공통 시간대를 기준으로 현재 시간 조회
        LocalDateTime now = ShipmentTimeUtils.now();

        for (LatestReadingView reading : readings) {

            LocalDateTime receivedAt = reading.getReceivedAt();

            // 수신 이력이 없으면 수신 상태를 판단할 수 없다.
            if (receivedAt == null) {

                reading.setReceiveStatus(ReceiveStatus.UNKNOWN.name());
                reading.setReceiveDelayMinutes(null);

                continue;
            }

            // 마지막 수신 시간부터 현재까지 경과한 시간 계산
            long delayMinutes = Math.max(0, Duration.between(receivedAt, now).toMinutes());

            reading.setReceiveDelayMinutes(delayMinutes);

            ReceiveStatus receiveStatus;

            // 경과 시간에 따른 수신 상태 판단
            if (delayMinutes > RECEIVE_DISCONNECTED_MINUTES) {

                receiveStatus = ReceiveStatus.DISCONNECTED;

            } else if (delayMinutes > RECEIVE_DELAY_MINUTES) {

                receiveStatus = ReceiveStatus.DELAY;

            } else {

                receiveStatus = ReceiveStatus.NORMAL;
            }

            // 기존 DTO 및 화면과의 호환성을 위해 문자열로 저장한다.
            reading.setReceiveStatus(receiveStatus.name());
        }
    }

    /**
     * 운송 기본 정보를 조회한다.
     *
     * 운송 상세, 센서 그래프, 운행 경로 조회 시
     * 운송 존재 여부를 확인하기 위한 공통 메서드이다.
     */
    private ShipmentDetailView findRequiredShipment(Long shipmentId) {

        ShipmentDetailView shipment = shipmentMapper.findDetailById(shipmentId);

        if (shipment == null) {

            throw new IllegalArgumentException("존재하지 않는 운송입니다. shipmentId=" + shipmentId);
        }

        return shipment;
    }
}