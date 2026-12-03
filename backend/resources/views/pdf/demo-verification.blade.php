<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>CareerHub Demo Verification Record</title>
    <style>
        @page { size: A4 portrait; margin: 22mm 20mm; }
        body { color: #1E2620; font-family: "DejaVu Sans", sans-serif; font-size: 11pt; line-height: 1.55; }
        .header { border-bottom: 2px solid #2B362E; padding-bottom: 16px; }
        .brand { font-size: 17pt; font-weight: bold; letter-spacing: 1px; color: #2B362E; }
        .eyebrow { color: #A37E5E; font-size: 9pt; font-weight: bold; letter-spacing: 1.5px; margin-top: 14px; text-transform: uppercase; }
        h1 { font-size: 23pt; line-height: 1.2; margin: 10px 0 8px; }
        .intro { color: #4A544D; margin: 0 0 24px; }
        .notice { background: #FAF9F5; border: 1px solid #E5E2DC; padding: 13px 16px; margin: 18px 0 25px; }
        .notice strong { color: #2B362E; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border-bottom: 1px solid #E5E2DC; padding: 13px 0; text-align: left; vertical-align: top; }
        th { color: #4A544D; font-size: 9pt; font-weight: normal; width: 37%; }
        td { font-weight: bold; overflow-wrap: break-word; }
        .footer { border-top: 1px solid #E5E2DC; color: #4A544D; font-size: 9pt; margin-top: 32px; padding-top: 13px; }
    </style>
</head>
<body>
    <div class="header">
        <div class="brand">CareerHub</div>
        <div class="eyebrow">Seeded demo document</div>
    </div>
    <h1>Company verification record</h1>
    <p class="intro">Company profile details prepared for administrator review testing.</p>
    <div class="notice"><strong>Demo Notice</strong><br>This is a seeded demo document for review testing only. It is not a government registration certificate or proof of business verification.</div>
    <table>
        <tr><th>Company Name</th><td>{{ $company->company_name }}</td></tr>
        <tr><th>Email</th><td>{{ $company->email }}</td></tr>
        <tr><th>Specialization</th><td>{{ $company->industry }}</td></tr>
        <tr><th>City</th><td>{{ $company->location }}</td></tr>
        <tr><th>Verification Status</th><td>{{ ucfirst($company->verification_status) }}</td></tr>
        <tr><th>Reference ID</th><td>{{ $referenceId }}</td></tr>
    </table>
    <div class="footer">CareerHub demonstration data &middot; For internal review testing</div>
</body>
</html>
