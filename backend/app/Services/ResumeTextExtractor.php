<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use RuntimeException;
use Smalot\PdfParser\Parser;
use ZipArchive;

class ResumeTextExtractor
{
    public function extract(UploadedFile $file): string
    {
        $extension = strtolower($file->getClientOriginalExtension());

        $text = match ($extension) {
            'pdf' => (new Parser)->parseFile($file->getRealPath())->getText(),
            'docx' => $this->extractDocx($file->getRealPath()),
            default => throw new RuntimeException('Only PDF and DOCX documents are supported.'),
        };

        $text = str_replace(["\r\n", "\r"], "\n", $text);
        $text = preg_replace('/[\t\x{00A0} ]+/u', ' ', $text) ?? $text;
        $text = preg_replace('/ *\n */u', "\n", $text) ?? $text;
        $text = trim(preg_replace('/\n{3,}/u', "\n\n", $text) ?? $text);

        if ($text === '') {
            throw new RuntimeException('No readable text was found in the uploaded resume.');
        }

        return mb_substr($text, 0, 200000);
    }

    private function extractDocx(string $path): string
    {
        $archive = new ZipArchive;
        if ($archive->open($path) !== true) {
            throw new RuntimeException('The uploaded DOCX file could not be opened.');
        }

        try {
            $xml = $archive->getFromName('word/document.xml');
        } finally {
            $archive->close();
        }

        if (! is_string($xml) || strlen($xml) > 5000000) {
            throw new RuntimeException('The uploaded DOCX document is invalid or too large to parse.');
        }

        $document = simplexml_load_string($xml, options: LIBXML_NONET | LIBXML_NOBLANKS);
        if ($document === false) {
            throw new RuntimeException('The uploaded DOCX document contains invalid XML.');
        }

        $paragraphs = $document->xpath('//*[local-name()="p"]') ?: [];
        $lines = [];
        foreach ($paragraphs as $paragraph) {
            $textNodes = $paragraph->xpath('.//*[local-name()="t"]') ?: [];
            $line = implode('', array_map(static fn (\SimpleXMLElement $node): string => (string) $node, $textNodes));
            if (trim($line) !== '') {
                $lines[] = $line;
            }
        }

        return implode("\n", $lines);
    }
}
