package com.partuni.cv;

/** A CV's PDF bytes with the name to download it under. */
public record CVFile(String filename, byte[] content) {
}
