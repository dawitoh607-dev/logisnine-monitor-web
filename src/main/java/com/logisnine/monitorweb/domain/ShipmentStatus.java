package com.logisnine.monitorweb.domain;

public enum ShipmentStatus {

    READY("운송대기"),
    IN_PROGRESS("운송중"),
    COMPLETED("운송완료");

    // 화면에 표시할 운송 상태명
    private final String displayName;


    ShipmentStatus(String displayName) {
        this.displayName = displayName;
    }


    /**
     * 화면 표시용 상태명을 반환한다.
     */
    public String getDisplayName() {

        return displayName;
    }


    /**
     * 전달받은 상태 코드가 현재 Enum의 상태와 일치하는지 확인한다.
     * <p>
     * 상태 코드가 NULL이어도 안전하게 비교할 수 있다.
     */
    public boolean matches(String status) {

        return name().equals(status);
    }


    /**
     * DB에서 조회한 상태 코드를 Enum으로 변환한다.
     * <p>
     * 정의되지 않은 상태 코드인 경우 NULL을 반환한다.
     */
    public static ShipmentStatus fromCode(String status) {

        for (ShipmentStatus shipmentStatus : values()) {

            if (shipmentStatus.matches(status)) {
                return shipmentStatus;
            }
        }

        return null;
    }


    /**
     * 상태 코드에 해당하는 화면 표시용 상태명을 반환한다.
     * <p>
     * 정의되지 않은 상태 코드인 경우 기존 값을 그대로 반환한다.
     */
    public static String displayNameOf(String status) {

        ShipmentStatus shipmentStatus = fromCode(status);

        return shipmentStatus != null ? shipmentStatus.getDisplayName() : status;
    }
}