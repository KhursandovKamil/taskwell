package com.taskwell.userservice;

import static org.assertj.core.api.Assertions.assertThat;

import com.taskwell.common.WhereNotDeleted;
import org.junit.jupiter.api.Test;

@WhereNotDeleted
class WhereNotDeletedMarkedEntity {}

class WhereNotDeletedReferenceTest {

  @Test
  void whereNotDeletedCanBeReferencedFromUserService() {
    assertThat(WhereNotDeletedMarkedEntity.class.isAnnotationPresent(WhereNotDeleted.class))
        .isTrue();
  }
}
