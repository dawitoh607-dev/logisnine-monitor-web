package com.logisnine.monitorweb.mapper;

import com.logisnine.monitorweb.dto.JudgementRuleView;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface JudgementRuleMapper {

    /**
     * 현재 사용 가능한 판정 기준 목록을 조회한다.
     * <p>
     * 운송 등록 및 수정 화면의 판정 기준 선택 항목에 사용한다.
     */
    List<JudgementRuleView> findEnabledRules();
}