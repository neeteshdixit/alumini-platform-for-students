package com.alumniconnect.repository;

import com.alumniconnect.model.Connection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConnectionRepository extends JpaRepository<Connection, Long> {

    // Incoming requests for current user (where current user is receiver)
    List<Connection> findByReceiverIdAndStatusOrderByCreatedAtDesc(Long receiverId, String status);

    // Outgoing requests by current user
    List<Connection> findBySenderIdAndStatusOrderByCreatedAtDesc(Long senderId, String status);

    // Check specific connection between two users in either direction
    @Query("SELECT c FROM Connection c WHERE (c.sender.id = :u1 AND c.receiver.id = :u2) OR (c.sender.id = :u2 AND c.receiver.id = :u1)")
    Optional<Connection> findConnectionBetween(@Param("u1") Long u1, @Param("u2") Long u2);

    // All active connections for a user
    @Query("SELECT c FROM Connection c WHERE (c.sender.id = :userId OR c.receiver.id = :userId) AND c.status = 'ACCEPTED'")
    List<Connection> findActiveConnectionsForUser(@Param("userId") Long userId);

    @Query("SELECT COUNT(c) FROM Connection c WHERE (c.sender.id = :userId OR c.receiver.id = :userId) AND c.status = 'ACCEPTED'")
    long countActiveConnectionsForUser(@Param("userId") Long userId);

    @Query("SELECT c FROM Connection c WHERE c.sender.id = :userId OR c.receiver.id = :userId")
    List<Connection> findAllConnectionsInvolvingUser(@Param("userId") Long userId);

    @Modifying
    @Query("DELETE FROM Connection c WHERE c.sender.id = :userId OR c.receiver.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
