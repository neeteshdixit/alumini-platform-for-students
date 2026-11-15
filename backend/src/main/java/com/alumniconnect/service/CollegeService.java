package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.CollegeRequestDto;
import com.alumniconnect.model.College;
import com.alumniconnect.model.CollegeRequest;
import com.alumniconnect.repository.CollegeRepository;
import com.alumniconnect.repository.CollegeRequestRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CollegeService {

    private final CollegeRepository collegeRepository;
    private final CollegeRequestRepository collegeRequestRepository;

    public CollegeService(CollegeRepository collegeRepository, CollegeRequestRepository collegeRequestRepository) {
        this.collegeRepository = collegeRepository;
        this.collegeRequestRepository = collegeRequestRepository;

        // Seed initial top colleges if database table is empty
        if (this.collegeRepository.count() == 0) {
            this.collegeRepository.save(new College("IIT Kharagpur", "West Bengal", "Kharagpur"));
            this.collegeRepository.save(new College("IIT Bombay", "Maharashtra", "Mumbai"));
            this.collegeRepository.save(new College("IIT Delhi", "Delhi", "New Delhi"));
            this.collegeRepository.save(new College("BITS Pilani", "Rajasthan", "Pilani"));
            this.collegeRepository.save(new College("NIT Trichy", "Tamil Nadu", "Tiruchirappalli"));
            this.collegeRepository.save(new College("RGPV Bhopal", "Madhya Pradesh", "Bhopal"));
        }
    }

    public ApiResponse<List<College>> getAllColleges() {
        return ApiResponse.success("Colleges retrieved.", collegeRepository.findAll());
    }

    public ApiResponse<CollegeRequest> submitCollegeRequest(CollegeRequestDto dto) {
        if (dto.getCollegeName() == null || dto.getCollegeName().trim().isBlank()) {
            return ApiResponse.error("College name is required.");
        }

        String normalizedName = dto.getCollegeName().trim();
        if (collegeRepository.existsByNameIgnoreCase(normalizedName)) {
            return ApiResponse.error("This college is already registered in the platform directory.");
        }

        CollegeRequest req = new CollegeRequest();
        req.setCollegeName(normalizedName);
        req.setState(dto.getState() != null ? dto.getState().trim() : "India");
        req.setCity(dto.getCity() != null ? dto.getCity().trim() : "");
        req.setRequesterName(dto.getRequesterName());
        req.setRequesterEmail(dto.getRequesterEmail());
        req.setStatus("PENDING");
        req.setCreatedAt(LocalDateTime.now());

        CollegeRequest saved = collegeRequestRepository.save(req);
        return ApiResponse.success("College request submitted! It will be reviewed and approved by the Super Admin.", saved);
    }
}
