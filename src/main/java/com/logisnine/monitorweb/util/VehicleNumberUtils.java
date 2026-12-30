package com.logisnine.monitorweb.util;

import java.util.Locale;

public final class VehicleNumberUtils {

    // 정적 메서드만 제공하는 클래스이므로 객체 생성을 방지한다.
    private VehicleNumberUtils() {
    }


    /**
     * 차량번호 입력 형식을 정규화한다.
     * <p>
     * 입력값에 포함된 공백을 제거하고
     * 영문자를 대문자로 변환한다.
     * <p>
     * 운송 등록 및 QR 체크인 시 동일한 차량번호 비교 기준을 적용한다.
     */
    public static String normalize(String vehicleNumber) {

        if (vehicleNumber == null) {
            return null;
        }

        return vehicleNumber.replaceAll("\\s+", "").trim().toUpperCase(Locale.ROOT);
    }
}