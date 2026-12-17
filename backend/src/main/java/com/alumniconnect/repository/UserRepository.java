package com.alumniconnect.repository;

import com.alumniconnect.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    List<User> findByRoleIgnoreCase(String role);

    boolean existsByEmail(String email);

    // College suggestions: user ke same college ke peers (par khud ko chhod kar)
    List<User> findByCollegeIgnoreCaseAndIdNot(String college, Long id);

    List<User> findAllByIdNot(Long id);

    // Admin checks: Sirf ek admin allow karne ke liye
    boolean existsByRole(String role);

    long countByRole(String role);

    @Query("SELECT u FROM User u WHERE u.id <> :excludeId AND (" +
           "LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.skills, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.company, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.college, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.branch, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.designation, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.headline, '')) LIKE LOWER(CONCAT('%', :q, '%')))")
    List<User> searchUsers(@Param("q") String q, @Param("excludeId") Long excludeId);
}