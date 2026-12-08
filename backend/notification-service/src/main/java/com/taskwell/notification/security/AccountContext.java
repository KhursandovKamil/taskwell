package com.taskwell.notification.security;

import java.util.Objects;
import org.springframework.lang.Nullable;

/**
 * Request-scoped holder for JWT claims extracted from the Authorization header. Populated by {@link
 * JwtAuthenticationFilter} and cleared in a finally block.
 */
public final class AccountContext {

  private static final ThreadLocal<AccountContext> CURRENT = new ThreadLocal<>();

  @Nullable private final String accountId;
  @Nullable private final String subjectId;
  @Nullable private final String role;
  @Nullable private final String type;

  private AccountContext(
      @Nullable String accountId,
      @Nullable String subjectId,
      @Nullable String role,
      @Nullable String type) {
    this.accountId = accountId;
    this.subjectId = subjectId;
    this.role = role;
    this.type = type;
  }

  @Nullable
  public String getAccountId() {
    return accountId;
  }

  @Nullable
  public String getSubjectId() {
    return subjectId;
  }

  @Nullable
  public String getRole() {
    return role;
  }

  @Nullable
  public String getType() {
    return type;
  }

  public static void set(
      @Nullable String accountId,
      @Nullable String subjectId,
      @Nullable String role,
      @Nullable String type) {
    CURRENT.set(new AccountContext(accountId, subjectId, role, type));
  }

  @Nullable
  public static AccountContext get() {
    return CURRENT.get();
  }

  @Nullable
  public static String getAccountIdOrNull() {
    AccountContext ctx = CURRENT.get();
    return ctx != null ? ctx.accountId : null;
  }

  @Nullable
  public static String getSubjectIdOrNull() {
    AccountContext ctx = CURRENT.get();
    return ctx != null ? ctx.subjectId : null;
  }

  @Nullable
  public static String getRoleOrNull() {
    AccountContext ctx = CURRENT.get();
    return ctx != null ? ctx.role : null;
  }

  @Nullable
  public static String getTypeOrNull() {
    AccountContext ctx = CURRENT.get();
    return ctx != null ? ctx.type : null;
  }

  public static void clear() {
    CURRENT.remove();
  }

  public static boolean isAuthenticated() {
    return CURRENT.get() != null;
  }

  public static boolean isOwner() {
    AccountContext ctx = CURRENT.get();
    return ctx != null && Objects.equals(ctx.role, "OWNER");
  }

  public static boolean isOwnerOrAdmin() {
    AccountContext ctx = CURRENT.get();
    return ctx != null && (Objects.equals(ctx.role, "OWNER") || Objects.equals(ctx.role, "ADMIN"));
  }

  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof AccountContext that)) return false;
    return Objects.equals(accountId, that.accountId)
        && Objects.equals(subjectId, that.subjectId)
        && Objects.equals(role, that.role)
        && Objects.equals(type, that.type);
  }

  @Override
  public int hashCode() {
    return Objects.hash(accountId, subjectId, role, type);
  }

  @Override
  public String toString() {
    return "AccountContext{"
        + "accountId='"
        + accountId
        + '\''
        + ", subjectId='"
        + subjectId
        + '\''
        + ", role='"
        + role
        + '\''
        + ", type='"
        + type
        + '\''
        + '}';
  }
}
