package com.taskwell.userservice.repository;

import com.taskwell.userservice.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

  Optional<User> findByEmailAndIsDeletedFalseAndIsHiddenFalse(String email);

  Optional<User> findByIdAndParentIdIsNullAndIsDeletedFalseAndIsHiddenFalse(Long id);

  Optional<User> findByIdAndParentIdAndIsDeletedFalseAndIsHiddenFalse(Long id, Long parentId);

  List<User> findByParentIdAndIsDeletedFalseAndIsHiddenFalse(Long parentId);
}
