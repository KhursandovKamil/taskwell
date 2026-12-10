package com.taskwell.userservice.mapper;

import com.taskwell.userservice.dto.AccountMemberResponse;
import com.taskwell.userservice.dto.UserResponse;
import com.taskwell.userservice.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    componentModel = org.mapstruct.MappingConstants.ComponentModel.SPRING)
public interface UserMapper {

  @Mapping(target = "isDeleted", source = "isDeleted")
  @Mapping(target = "isHidden", source = "isHidden")
  @Mapping(target = "parentId", source = "parentId")
  UserResponse toDTO(User entity);

  AccountMemberResponse toAccountMemberDTO(User entity);
}
