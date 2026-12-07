package com.taskwell.userservice.service;

import com.taskwell.userservice.dto.ProfileRequest;
import com.taskwell.userservice.dto.ProfileResponse;
import com.taskwell.userservice.entity.Profile;
import com.taskwell.userservice.mapper.ProfileMapper;
import com.taskwell.userservice.repository.ProfileRepository;
import com.taskwell.userservice.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDateTime;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class ProfileService {

  private final ProfileRepository profileRepository;
  private final UserRepository userRepository;
  private final ProfileMapper profileMapper;
  private final JdbcTemplate jdbcTemplate;

  public ProfileService(
      ProfileRepository profileRepository,
      UserRepository userRepository,
      ProfileMapper profileMapper,
      JdbcTemplate jdbcTemplate) {
    this.profileRepository = profileRepository;
    this.userRepository = userRepository;
    this.profileMapper = profileMapper;
    this.jdbcTemplate = jdbcTemplate;
  }

  public Optional<ProfileResponse> getProfile(Long userId) {
    return profileRepository.findById(userId).map(profileMapper::toDTO);
  }

  @Transactional
  public ProfileResponse saveProfile(Long userId, ProfileRequest request) {
    boolean userExists = userRepository.findByIdAndIsDeletedFalse(userId).isPresent();
    if (!userExists) {
      throw new EntityNotFoundException("User not found");
    }
    Optional<Profile> existing = profileRepository.findById(userId);
    if (existing.isPresent()) {
      Profile profile = existing.get();
      updateProfile(profile, request);
      log.info("saveProfile userId={} created=false", userId);
      return profileMapper.toDTO(profile);
    }
    Profile profile = newProfile(userId, request);
    jdbcTemplate.update(
        """
        INSERT INTO profiles (id, phone, address, country_code, city, linkedin_url, facebook_url, website, bio, inserted_on, updated_on)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        profile.getId(),
        profile.getPhone(),
        profile.getAddress(),
        profile.getCountryCode(),
        profile.getCity(),
        profile.getLinkedinUrl(),
        profile.getFacebookUrl(),
        profile.getWebsite(),
        profile.getBio(),
        profile.getInsertedOn(),
        profile.getUpdatedOn());
    log.info("saveProfile userId={} created=true", userId);
    return profileMapper.toDTO(profile);
  }

  private Profile newProfile(Long userId, ProfileRequest request) {
    LocalDateTime now = LocalDateTime.now();
    Profile profile = profileMapper.toEntity(request);
    profile.setId(userId);
    profile.setCreatedOn(now);
    profile.setUpdatedOn(now);
    return profile;
  }

  private Profile updateProfile(Profile existing, ProfileRequest request) {
    existing.setPhone(request.phone());
    existing.setAddress(request.address());
    existing.setCountryCode(request.countryCode());
    existing.setCity(request.city());
    existing.setLinkedinUrl(request.linkedinUrl());
    existing.setFacebookUrl(request.facebookUrl());
    existing.setWebsite(request.website());
    existing.setBio(request.bio());
    return existing;
  }
}
