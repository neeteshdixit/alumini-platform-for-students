package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.CollegeRequestDto;
import com.alumniconnect.model.College;
import com.alumniconnect.model.CollegeRequest;
import com.alumniconnect.service.CollegeService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/colleges")
public class CollegeController {

    private final CollegeService collegeService;

    public CollegeController(CollegeService collegeService) {
        this.collegeService = collegeService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<College>>> getAllColleges() {
        return ResponseEntity.ok(collegeService.getAllColleges());
    }

    @PostMapping("/request")
    public ResponseEntity<ApiResponse<CollegeRequest>> requestCollege(@RequestBody CollegeRequestDto dto) {
        ApiResponse<CollegeRequest> resp = collegeService.submitCollegeRequest(dto);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }
}
