package com.partuni.cv;

import com.partuni.common.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/cvs")
public class CVController {

    private final CVService cvService;

    public CVController(CVService cvService) {
        this.cvService = cvService;
    }

    @GetMapping
    public List<CVResponse> list(@AuthenticationPrincipal CurrentUser user) {
        return cvService.list(user.accountId());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public CVResponse upload(@AuthenticationPrincipal CurrentUser user,
                             @RequestPart("file") MultipartFile file,
                             @RequestParam(required = false) String displayName) throws IOException {
        return cvService.upload(user.accountId(), file.getBytes(), file.getOriginalFilename(), displayName);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        cvService.archive(user.accountId(), id);
    }

    @GetMapping("/{id}/download")
    public DownloadResponse download(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return cvService.download(user.accountId(), id);
    }
}
