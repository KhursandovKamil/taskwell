package com.taskwell.userservice.repository;

import com.taskwell.userservice.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

  Optional<User> findByEmailAndIsDeletedFalse(String email);

  Optional<User> findByUsernameAndIsDeletedFalse(String username);

  Optional<User> findByIdAndIsDeletedFalse(Long id);

  Optional<User> findByIdAndParentIdIsNullAndIsDeletedFalse(Long id);

  Optional<User> findByIdAndParentIdAndIsDeletedFalse(Long id, Long parentId);

  List<User> findByParentIdAndIsDeletedFalse(Long parentId);
}
