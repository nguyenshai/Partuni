package com.partuni.application.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.partuni.common.storage.CVStorage;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVVersion;
import com.partuni.cv.CVVersionRepository;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Reads the parts of an application shared by the student and recruiter views (snapshots, history, CV). */
@Component
public class ApplicationViews {

    private final SubmittedInformationRepository submittedInfo;
    private final ApplicationStatusHistoryRepository history;
    private final CVVersionRepository cvs;
    private final CVStorage storage;
    private final ObjectMapper json;

    ApplicationViews(SubmittedInformationRepository submittedInfo, ApplicationStatusHistoryRepository history,
                     CVVersionRepository cvs, CVStorage storage, ObjectMapper json) {
        this.submittedInfo = submittedInfo;
        this.history = history;
        this.cvs = cvs;
        this.storage = storage;
        this.json = json;
    }

    public SubmittedInformation info(Application a) {
        return submittedInfo.findById(a.getId())
                .orElseThrow(() -> new IllegalStateException("No snapshot for application " + a.getId()));
    }

    public Map<String, Object> profile(SubmittedInformation info) {
        return read(info.getProfileSnapshot(), new TypeReference<LinkedHashMap<String, Object>>() {});
    }

    public List<Map<String, Object>> links(SubmittedInformation info) {
        return read(info.getPortfolioSnapshot(), new TypeReference<List<Map<String, Object>>>() {});
    }

    /** The submitted full names by application id, with one query; absent if a snapshot has none. */
    public Map<UUID, String> applicantNames(List<Application> applications) {
        Map<UUID, String> names = new HashMap<>();
        for (SubmittedInformation info : submittedInfo.findAllById(applications.stream().map(Application::getId).toList())) {
            Object name = profile(info).get("fullName");
            if (name != null) {
                names.put(info.getApplicationId(), name.toString());
            }
        }
        return names;
    }

    public List<HistoryEntry> history(Application a) {
        return history.findByApplicationIdOrderByChangedAtAscIdAsc(a.getId()).stream()
                .map(h -> new HistoryEntry(h.getStatusTo(), h.getChangedAt(), h.getMessage()))
                .toList();
    }

    public CVVersion cv(Application a) {
        return cvs.findById(a.getCvVersionId())
                .orElseThrow(() -> new IllegalStateException("No CV " + a.getCvVersionId()));
    }

    /** The CV name as submitted (BR06). */
    public String cvDisplayName(Application a) {
        String sent = info(a).getCvDisplayName();
        return sent != null ? sent : cv(a).getDisplayName();
    }

    /** The submitted PDF, even if the student later removed it from the library (D3). */
    public CVFile cvFile(Application a) {
        CVVersion cv = cv(a);
        byte[] content = storage.load(cv.getId())
                .orElseThrow(() -> new IllegalStateException("No stored file for CV " + cv.getId()));
        return new CVFile(cv.getOriginalFilename(), content);
    }

    private <T> T read(String value, TypeReference<T> type) {
        try {
            return json.readValue(value, type);
        } catch (IOException e) {
            throw new IllegalStateException("Unreadable snapshot", e);
        }
    }
}
