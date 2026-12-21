package com.krishimitra.service;

import com.krishimitra.dto.ExpertRatingRequest;
import com.krishimitra.entity.*;
import com.krishimitra.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.LinkedHashMap;
import java.util.Map;

@Service @RequiredArgsConstructor
public class ExpertRatingService {
    private final ExpertQueryRepository queryRepository;
    private final ExpertRatingRepository ratingRepository;
    private final ExpertPointTransactionRepository pointRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public ExpertRating submitRating(Long queryId, Long farmerId, ExpertRatingRequest request) {
        ExpertQuery query = queryRepository.findById(queryId).orElseThrow(() -> new IllegalArgumentException("Consultation not found"));
        if (!query.getFarmerId().equals(farmerId)) throw new SecurityException("You can only rate your own consultation");
        if (query.getStatus() != ExpertQuery.Status.CLOSED) throw new IllegalStateException("You can rate a consultation after it has been resolved");
        if (query.getExpertId() == null) throw new IllegalStateException("No expert is assigned to this consultation");
        if (ratingRepository.findByQueryId(queryId).isPresent()) throw new IllegalStateException("This consultation has already been rated");
        User expert = userRepository.findById(query.getExpertId()).orElseThrow(() -> new IllegalStateException("Assigned expert no longer exists"));
        if (expert.getRole() != User.Role.EXPERT) throw new IllegalStateException("Assigned account is not an expert");

        int points = request.getRating(); // transparent, bounded 1-5 points; one rating per resolved query
        ExpertRating rating = new ExpertRating();
        rating.setQueryId(queryId); rating.setFarmerId(farmerId); rating.setExpertId(query.getExpertId());
        rating.setRating(request.getRating()); rating.setComment(request.getComment()); rating.setPointsAwarded(points);
        ExpertRating saved = ratingRepository.save(rating);

        ExpertPointTransaction transaction = new ExpertPointTransaction();
        transaction.setExpertId(query.getExpertId()); transaction.setQueryId(queryId);
        transaction.setPoints(points); transaction.setReason("Farmer consultation rating: " + request.getRating() + "/5");
        pointRepository.save(transaction);
        notificationService.createNotification(query.getExpertId(), "New farmer feedback",
                "A farmer rated your resolved consultation " + request.getRating() + "/5 and awarded " + points + " reputation points.", "FEEDBACK");
        return saved;
    }

    public ExpertRating getFarmerRating(Long queryId, Long farmerId) {
        ExpertQuery query = queryRepository.findById(queryId).orElseThrow(() -> new IllegalArgumentException("Consultation not found"));
        if (!query.getFarmerId().equals(farmerId)) throw new SecurityException("You can only view your own consultation rating");
        return ratingRepository.findByQueryId(queryId).orElse(null);
    }

    public Map<String, Object> performance(Long expertId) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("expertId", expertId);
        result.put("totalPoints", pointRepository.totalPoints(expertId));
        result.put("totalRatings", ratingRepository.countByExpertId(expertId));
        Double average = ratingRepository.averageRating(expertId);
        result.put("averageRating", average == null ? 0.0 : Math.round(average * 100.0) / 100.0);
        result.put("resolvedQueries", queryRepository.countByExpertIdAndStatus(expertId, ExpertQuery.Status.CLOSED));
        result.put("feedback", ratingRepository.findByExpertIdOrderByCreatedAtDesc(expertId));
        return result;
    }
}
