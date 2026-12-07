package com.taskwell.userservice.entity;

import com.taskwell.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "profiles")
public class Profile extends BaseEntity {

  @Column(name = "phone", nullable = false, length = 100)
  private String phone;

  @Column(name = "address", length = 500)
  private String address;

  @Column(name = "country_code", length = 10)
  private String countryCode;

  @Column(name = "city", length = 100)
  private String city;

  @Column(name = "linkedin_url", length = 500)
  private String linkedinUrl;

  @Column(name = "facebook_url", length = 500)
  private String facebookUrl;

  @Column(name = "website", length = 500)
  private String website;

  @Column(name = "bio", length = 65535)
  private String bio;

  public String getPhone() {
    return phone;
  }

  public void setPhone(String phone) {
    this.phone = phone;
  }

  public String getAddress() {
    return address;
  }

  public void setAddress(String address) {
    this.address = address;
  }

  public String getCountryCode() {
    return countryCode;
  }

  public void setCountryCode(String countryCode) {
    this.countryCode = countryCode;
  }

  public String getCity() {
    return city;
  }

  public void setCity(String city) {
    this.city = city;
  }

  public String getLinkedinUrl() {
    return linkedinUrl;
  }

  public void setLinkedinUrl(String linkedinUrl) {
    this.linkedinUrl = linkedinUrl;
  }

  public String getFacebookUrl() {
    return facebookUrl;
  }

  public void setFacebookUrl(String facebookUrl) {
    this.facebookUrl = facebookUrl;
  }

  public String getWebsite() {
    return website;
  }

  public void setWebsite(String website) {
    this.website = website;
  }

  public String getBio() {
    return bio;
  }

  public void setBio(String bio) {
    this.bio = bio;
  }
}
