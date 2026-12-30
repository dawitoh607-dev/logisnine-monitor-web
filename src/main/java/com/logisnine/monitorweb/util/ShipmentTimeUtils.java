package com.logisnine.monitorweb.util;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;

public final class ShipmentTimeUtils {

    // 로지스나인에서 사용하는 기본 시간대
    private static final ZoneId ZONE_ID = ZoneId.of("Asia/Seoul");


    private ShipmentTimeUtils() {
    }


    /**
     * 현재 한국 시간을 반환한다.
     * <p>
     * 서버의 기본 시간대 설정에 영향을 받지 않는다.
     */
    public static LocalDateTime now() {

        return LocalDateTime.now(ZONE_ID);
    }


    /**
     * 운송 소요 시간을 계산한다.
     * <p>
     * 운송 대기 : "-"
     * 운송 중   : 시작 시간부터 현재 시간까지
     * 운송 완료 : 시작 시간부터 종료 시간까지
     */
    public static String calculateElapsedTime(LocalDateTime startedAt, LocalDateTime endedAt) {

        // 운송이 시작되지 않은 경우 소요 시간 없음
        if (startedAt == null) {
            return "-";
        }

        // 종료된 운송은 종료 시간을 기준으로 계산한다.
        LocalDateTime targetTime = endedAt != null ? endedAt : now();

        Duration duration = Duration.between(startedAt, targetTime);

        long hours = duration.toHours();
        long minutes = duration.toMinutesPart();

        return hours + "시간 " + minutes + "분";
    }
}