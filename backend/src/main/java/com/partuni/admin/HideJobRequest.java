package com.partuni.admin;

/** Body of POST /admin/jobs/{id}/hide. {@code version} is the one the admin read (409 if stale). */
public record HideJobRequest(Category category, String note, Long version) {

    public enum Category {
        MISLEADING("Misleading content"), PROHIBITED("Prohibited content"), FRAUD("Suspected fraud");

        private final String label;

        Category(String label) {
            this.label = label;
        }

        public String label() {
            return label;
        }
    }
}
