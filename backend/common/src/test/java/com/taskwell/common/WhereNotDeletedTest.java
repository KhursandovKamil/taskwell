package com.taskwell.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.junit.jupiter.api.Test;

class WhereNotDeletedTest {

  @Test
  void whereNotDeletedIsAnAnnotation() {
    assertThat(WhereNotDeleted.class.isAnnotation()).isTrue();
  }

  @Test
  void whereNotDeletedTargetsEntityTypes() {
    Target target = WhereNotDeleted.class.getAnnotation(Target.class);

    assertThat(target).isNotNull();
    assertThat(target.value()).contains(ElementType.TYPE);
  }

  @Test
  void whereNotDeletedIsRetainedAtRuntime() {
    Retention retention = WhereNotDeleted.class.getAnnotation(Retention.class);

    assertThat(retention).isNotNull();
    assertThat(retention.value()).isEqualTo(RetentionPolicy.RUNTIME);
  }

  @Test
  void whereNotDeletedIsDocumented() {
    assertThat(WhereNotDeleted.class.getAnnotation(Documented.class)).isNotNull();
  }

  @Test
  void whereNotDeletedHasNoMembers() {
    assertThat(WhereNotDeleted.class.getDeclaredMethods()).isEmpty();
  }
}
