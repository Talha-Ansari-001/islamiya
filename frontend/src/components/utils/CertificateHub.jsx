// Printable Bonafide Template snippet matching your physical form:
export function printBonafideCertificate(student, meta) {
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
      <head>
        <title>Bonafide Certificate - ${student.full_name}</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 40px; color: #000; line-height: 1.8; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 30px; }
          .header h2 { margin: 0; font-size: 22px; font-weight: bold; }
          .header p { margin: 4px 0; font-size: 13px; }
          .ref-row { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 40px; font-size: 14px; }
          .title { text-align: center; font-size: 18px; font-weight: bold; text-decoration: underline; margin-bottom: 35px; letter-spacing: 0.5px; }
          .content { font-size: 16px; text-align: justify; }
          .fill { border-bottom: 1px dotted #000; display: inline-block; padding: 0 10px; font-weight: bold; }
          .footer { display: flex; justify-content: space-between; margin-top: 80px; font-size: 15px; font-weight: bold; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>H. M. Y. MATRU ENGLISH SCHOOL</h2>
          <p>Hafiz Nagar, Dargah Diwan Shah, Narpoli, Bhiwandi-421305, Dist. Thaneeee</p>
        </div>
        
        <div class="ref-row">
          <span>Ref. No.: ${meta.ref_no}</span>
          <span>Date: ${meta.issue_date}</span>
        </div>

        <div class="title">BONAFIDE AND CHARACTER CERTIFICATE</div>

        <div class="content">
          <p>This is to certify that <span class="fill" style="min-width: 350px;">${student.full_name}</span><br>
          is a bonafide student of this institute. He / She is studying in <span class="fill" style="min-width: 100px;">${student.std}</span> class<br>
          during the academic year <span class="fill" style="min-width: 150px;">${meta.academic_year}</span>.<br>
          His / Her Date of Birth according to the school record is <span class="fill" style="min-width: 200px;">${student.dob || '________________'}</span>.<br>
          His / Her Place of Birth as per the school record is <span class="fill" style="min-width: 250px;">${student.birth_place || '________________'}</span>.<br>
          His / Her caste as per school record is <span class="fill" style="min-width: 200px;">${student.caste || '________________'}</span>.<br>
          He / She bears a good moral character.</p>
        </div>

        <div style="margin-top: 30px; font-size: 14px;">
          <strong>Place:</strong> <span class="fill">${meta.place}</span>
        </div>

        <div class="footer">
          <div>Clerk / Office Seal</div>
          <div>Principal Signature</div>
        </div>
        
        <script>window.print();</script>
      </body>
    </html>
  `);
  printWindow.document.close();
}