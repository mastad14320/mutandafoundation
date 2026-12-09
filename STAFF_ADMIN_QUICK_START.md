# Mutanda Foundation Staff Admin Quick Start

## Create an account and sign in

1. Open `/login.html` and complete **Create account** with your name, email, and a password of at least 12 characters.
2. Confirm your email if requested.
3. Ask the chief administrator to review your account and grant **Editor** or **Admin** access.
4. Once approved, enter your email and password under **Sign in**.

New accounts start with the restricted **User** role and cannot access the staff workspace until promoted. Use a strong password and do not share login details.

## Promote registered accounts

Only an administrator can manage account roles.

1. Sign in and open **Staff Access** in the sidebar.
2. Locate the registered account and choose **Editor** or **Admin**.
3. Select **Save role**. The account can access staff tools after signing in again.
4. Choose **User** to revoke staff access. The last administrator cannot be demoted.

## Workspace

The sidebar switches between:

- Homepage Hero
- Leadership and Governance
- Partnerships and Donors
- Projects and Activities
- News and Updates
- Reports and Publications
- Media Library

Use the browser back or forward buttons or the sidebar to move between sections. Select **Sign out** before leaving a shared device.

## Upload an image or PDF

1. Open **Media Library**, or select the media picker in a content form.
2. Drag a file onto the upload area or choose a file.
3. Images must be JPEG, PNG, or WebP and no larger than 5 MB.
4. PDFs must be PDF format and no larger than 20 MB.
5. Add descriptive alt text to every informative image.

Review the preview before confirming the upload. The system creates a unique filename, so existing files are not overwritten.

## Update homepage content

1. Open **Homepage Hero**.
2. Enter the approved headline, supporting text, CTA label, and destination URL.
3. Choose the background image through the media picker.
4. Review the live preview and set the image focal position.
5. Save, then open the public homepage in a separate tab to confirm the result.

Only publish verified contact details and approved copy. Do not replace the Foundation logo or invent office, founder, donor, or staff information.

## Publish and unpublish

- Use the published/draft switch or status control in the relevant content section.
- Draft items remain hidden from public visitors.
- Published items should appear on the public website after the Supabase change is saved.
- Before deleting a record or media file, confirm that it is not used by another published item.

## Troubleshooting

### Sign-in does not work

- Confirm your email address and password.
- If the page says your account is waiting for staff access, ask the chief administrator to promote your account.
- If sign-up fails, confirm public email/password sign-up is enabled in Supabase Auth.

### A draft does not appear publicly

- Confirm it is marked Published.
- Refresh the public page.
- Confirm the item has a valid publication date where required.

### Upload is rejected

- Check the file type and size.
- Rename the file if necessary and try again.
- For PDFs, confirm it is not password protected or corrupted.

### The website is unavailable

- Do not repeatedly retry or delete content.
- Record the time, page, action attempted, and exact error message.
- Contact the website administrator for Supabase or hosting support.
