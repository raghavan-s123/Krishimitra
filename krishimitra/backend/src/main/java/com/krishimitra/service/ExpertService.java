package com.krishimitra.service;

import com.krishimitra.entity.ExpertChatMessage;
import com.krishimitra.entity.ExpertQuery;
import com.krishimitra.entity.User;
import com.krishimitra.repository.ExpertChatMessageRepository;
import com.krishimitra.repository.ExpertQueryRepository;
import com.krishimitra.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service @RequiredArgsConstructor
public class ExpertService {
    private final ExpertQueryRepository expertQueryRepository;
    private final ExpertChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public ExpertQuery askExpert(Long farmerId, String question) {
        if (question == null || question.isBlank() || question.length() > 5000) throw new IllegalArgumentException("Question must contain 1-5000 characters");
        User farmer = userRepository.findById(farmerId).orElseThrow(() -> new IllegalArgumentException("Farmer not found"));
        if (farmer.getRole() != User.Role.FARMER) throw new SecurityException("Only farmers can create consultations");
        ExpertQuery query = new ExpertQuery(); query.setFarmerId(farmerId); query.setQuestion(question.trim()); query.setStatus(ExpertQuery.Status.PENDING);
        ExpertQuery saved = expertQueryRepository.save(query);
        for (User expert : userRepository.findByRole(User.Role.EXPERT)) {
            notificationService.createNotification(expert.getId(), "New farmer consultation", "A farmer submitted a new question. Open Farmer Queries to review it.", "EXPERT_QUERY");
        }
        return saved;
    }

    public List<ExpertQuery> getPendingQueries() { return expertQueryRepository.findByStatus(ExpertQuery.Status.PENDING); }

    @Transactional
    public ExpertQuery acceptQuery(Long queryId, Long expertId) {
        User expert = userRepository.findById(expertId).orElseThrow(() -> new IllegalArgumentException("Expert not found"));
        if (expert.getRole() != User.Role.EXPERT) throw new SecurityException("Only experts can accept consultations");
        ExpertQuery query = expertQueryRepository.findById(queryId).orElseThrow(() -> new IllegalArgumentException("Query not found"));
        if (query.getStatus() != ExpertQuery.Status.PENDING || query.getExpertId() != null) throw new IllegalStateException("This consultation has already been assigned");
        query.setExpertId(expertId); query.setStatus(ExpertQuery.Status.ACCEPTED);
        ExpertQuery saved = expertQueryRepository.save(query);
        notificationService.createNotification(query.getFarmerId(), "Expert accepted your question", "An agricultural expert has accepted your consultation.", "EXPERT_QUERY");
        return saved;
    }

    @Transactional
    public ExpertChatMessage sendMessage(Long queryId, Long senderId, String senderRole, String message) {
        if (message == null || message.isBlank() || message.length() > 5000) throw new IllegalArgumentException("Message must contain 1-5000 characters");
        ExpertQuery query = expertQueryRepository.findById(queryId).orElseThrow(() -> new IllegalArgumentException("Query not found"));
        boolean farmer = query.getFarmerId().equals(senderId) && "FARMER".equals(senderRole);
        boolean expert = query.getExpertId() != null && query.getExpertId().equals(senderId) && "EXPERT".equals(senderRole);
        if (!farmer && !expert) throw new SecurityException("You are not a participant in this consultation");
        if (query.getStatus() != ExpertQuery.Status.ACCEPTED) throw new IllegalStateException("This consultation is not open for messages");
        ExpertChatMessage chat = new ExpertChatMessage(); chat.setQueryId(queryId); chat.setSenderId(senderId); chat.setSenderRole(senderRole); chat.setMessage(message.trim());
        ExpertChatMessage saved = chatMessageRepository.save(chat);
        Long recipient = farmer ? query.getExpertId() : query.getFarmerId();
        notificationService.createNotification(recipient, farmer ? "New farmer message" : "Expert replied to your question",
                farmer ? "A farmer sent a message in your assigned consultation." : "Your agricultural expert sent you a reply.", "EXPERT_MESSAGE");
        return saved;
    }

    public List<ExpertChatMessage> getChatMessages(Long queryId, Long userId) {
        ExpertQuery query = expertQueryRepository.findById(queryId).orElseThrow(() -> new IllegalArgumentException("Query not found"));
        if (!query.getFarmerId().equals(userId) && (query.getExpertId() == null || !query.getExpertId().equals(userId)))
            throw new SecurityException("You are not a participant in this consultation");
        return chatMessageRepository.findByQueryIdOrderBySentAtAsc(queryId);
    }

    @Transactional
    public ExpertQuery closeQuery(Long queryId, Long expertId) {
        ExpertQuery query = expertQueryRepository.findById(queryId).orElseThrow(() -> new IllegalArgumentException("Query not found"));
        if (query.getExpertId() == null || !query.getExpertId().equals(expertId)) throw new SecurityException("Only the assigned expert can resolve this consultation");
        if (query.getStatus() != ExpertQuery.Status.ACCEPTED) throw new IllegalStateException("Only an active consultation can be resolved");
        query.setStatus(ExpertQuery.Status.CLOSED);
        ExpertQuery saved = expertQueryRepository.save(query);
        notificationService.createNotification(query.getFarmerId(), "Consultation resolved", "Your expert marked the consultation as resolved. You can now rate the advice.", "EXPERT_QUERY");
        return saved;
    }

    public List<ExpertQuery> getFarmerQueries(Long farmerId) { return expertQueryRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId); }
    public List<ExpertQuery> getExpertQueries(Long expertId) { return expertQueryRepository.findByExpertIdOrderByCreatedAtDesc(expertId); }
}
