package com.taskwell.userservice.mapper;

import com.taskwell.userservice.dto.ProfileRequest;
import com.taskwell.userservice.dto.ProfileResponse;
import com.taskwell.userservice.entity.Profile;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    componentModel = org.mapstruct.MappingConstants.ComponentModel.SPRING)
public interface ProfileMapper {

  @Mapping(target = "id", ignore = true)
  Profile toEntity(ProfileRequest request);

  ProfileResponse toDTO(Profile entity);
}
