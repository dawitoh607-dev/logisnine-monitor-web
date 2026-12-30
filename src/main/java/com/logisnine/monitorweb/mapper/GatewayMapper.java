package com.logisnine.monitorweb.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface GatewayMapper {

    /**
     * 등록되어 있으며 사용 가능한 Gateway인지 확인한다.
     */
    boolean existsUsableGateway(@Param("gatewayId") String gatewayId);


    /**
     * 해당 Gateway가 다른 운송에 할당되어 있는지 확인한다.
     * <p>
     * 할당 해제 시간이 없는 경우 활성 할당으로 판단한다.
     */
    boolean existsActiveAssignment(@Param("gatewayId") String gatewayId);


    /**
     * 운송에 Gateway 할당 이력을 등록한다.
     */
    void insertDeviceAssignment(@Param("shipmentId") Long shipmentId, @Param("gatewayId") String gatewayId);


    /**
     * 해당 운송의 장비 할당 이력을 삭제한다.
     */
    int deleteAssignments(@Param("shipmentId") Long shipmentId);
}