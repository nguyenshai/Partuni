package com.partuni.cv;

import com.partuni.common.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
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

    @PatchMapping("/{id}")
    public CVResponse rename(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id,
                             @RequestBody RenameRequest request) {
        return cvService.rename(user.accountId(), id, request.displayName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        cvService.archive(user.accountId(), id);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        CVFile file = cvService.download(user.accountId(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(file.filename(), StandardCharsets.UTF_8).build().toString())
                .body(file.content());
    }
}
