package com.logisnine.monitorweb.domain;

public enum ReceiveStatus {

    NORMAL("정상"),
    DELAY("수신 지연"),
    DISCONNECTED("수신 끊김"),
    UNKNOWN("확인 불가");

    private final String displayName;


    ReceiveStatus(String displayName) {
        this.displayName = displayName;
    }


    /**
     * 화면 표시용 수신 상태명을 반환한다.
     */
    public String getDisplayName() {

        return displayName;
    }
}