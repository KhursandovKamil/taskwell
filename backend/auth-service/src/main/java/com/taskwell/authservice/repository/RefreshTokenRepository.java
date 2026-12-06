package com.taskwell.authservice.repository;

import com.taskwell.authservice.entity.RefreshToken;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

  Optional<RefreshToken> findByTokenHash(String tokenHash);

  List<RefreshToken> findBySubjectIdAndRevokedAtIsNull(Long subjectId);

  void deleteBySubjectId(Long subjectId);

  @Modifying
  @Query(
      "UPDATE RefreshToken r SET r.revokedAt = :revokedAt "
          + "WHERE r.subjectId = :subjectId AND r.revokedAt IS NULL")
  void revokeActiveTokensBySubjectId(
      @Param("subjectId") Long subjectId, @Param("revokedAt") LocalDateTime revokedAt);
}
