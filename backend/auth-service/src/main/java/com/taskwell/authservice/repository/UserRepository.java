package com.taskwell.authservice.repository;

import com.taskwell.authservice.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

  Optional<User> findByEmail(String email);

  Optional<User> findByUsername(String username);

  Optional<User> findByIdAndParentIdIsNull(Long id);

  List<User> findByParentId(Long parentId);

  Optional<User> findByEmailVerificationToken(String token);
}
