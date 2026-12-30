package com.logisnine.monitorweb.domain;

public enum AlertType {

    TEMP_HIGH("온도 상한 이탈"),
    TEMP_LOW("온도 하한 이탈"),
    SHOCK("충격 감지");

    private final String displayName;


    AlertType(String displayName) {
        this.displayName = displayName;
    }


    /**
     * 화면 표시용 이벤트 유형명을 반환한다.
     */
    public String getDisplayName() {

        return displayName;
    }


    /**
     * 전달받은 이벤트 유형이 현재 Enum과 일치하는지 확인한다.
     */
    public boolean matches(String type) {

        return name().equals(type);
    }


    /**
     * 온도 상한 또는 하한 이탈 이벤트인지 확인한다.
     */
    public static boolean isTemperatureAlert(String type) {

        return TEMP_HIGH.matches(type) || TEMP_LOW.matches(type);
    }
}