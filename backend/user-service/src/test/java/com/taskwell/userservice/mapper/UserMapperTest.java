package com.taskwell.userservice.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.userservice.dto.AccountMemberResponse;
import com.taskwell.userservice.entity.User;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class UserMapperTest {

  private final UserMapper mapper = Mappers.getMapper(UserMapper.class);

  @Test
  void toAccountMemberDTOShouldMapMembershipFields() {
    User user = new User();

    user.setId(7L);
    user.setParentId(1L);
    user.setIsDeleted(false);

    AccountMemberResponse response = mapper.toAccountMemberDTO(user);

    assertThat(response).isEqualTo(new AccountMemberResponse(7L, 1L, false));
  }

  @Test
  void toAccountMemberDTOShouldReturnNullForNullUser() {
    assertThat(mapper.toAccountMemberDTO(null)).isNull();
  }
}
