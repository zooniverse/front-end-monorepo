# Components for User Settings Page

This folder contains all the unique components for the User Settings Page.

## Account Email Form

Used in: Email Settings page.

_Form._ This form allows users to view and edit their Panoptes User account's email.

Uses an explicit save button, with status messages.

## Account Name Form

Used in: Account Settings page.

_Form._ This form allows users to view and edit their Panoptes User account's display name and real name.

Uses an explicit save button, with status messages.

## Account Password Form

Used in: Account Settings page.

_Form._ ~~This form allows users to change their Panoptes User account's password.~~

~~Uses an explicit save button, with status messages.~~

2026.12.08: At the moment, PJC's standard `auth.changePassword()` [(link)](https://github.com/zooniverse/panoptes-javascript-client/blob/52b7165/lib/auth.js#L230) doesn't work. This is because in this chain of actions that constitutes `changePassword()`...

1. Send PUT request to `/users` to change password
2. Send DELETE to `/users/sign_out` to sign out
3. Sign in again with new password

...the Sign Out action fails, because the act of changing the password AUTOMATICALLY signs out the user, so there's nothing to sign out from.

As a workaround, we can direct users to https://www.zooniverse.org/reset-password . This isn't a good workaround though, as that page requires the user to be logged out.

## Big Label

Used in: all User Settings pages. (Account, Profile, Email)

_Content element._ This is the "big font" text - all caps, all bold. Should be used either as a `label` or a `h2`, e.g.

```
<BigLabel as="label" for="display_name">Display Name</BigLabel>
```

## Email Valid And Verified Status

Used in: Account Email Form

_Form component._ Shows ✅ or ❌ if the user's email is valid/invalid. Shows ✅ or ❌ if the user's email is verified/unverified. If the email is unverified, there's also an option to request a new verification email.

⚠ Accessibility warning: the "request verification email" functionality is designed to be fairly lightweight and separate from the actual form itself, and doesn't follow or more stringent accessibility patterns on the rest of the form.

## Form Checkbox Field

Used in: various Forms in Email Settings page.

_Form component._ A div that combines a single checkbox input with a label, and an optional help text.

## Form Input Field

Used in: Account Name Form.

_Form component._ A div that combines a single "input field": i.e., text input, label for that input, and an optional help text.

## Form Submit Button

_Form component._ A styled Grommet Button meant to be used with the Forms used in the User Settings Page. [Has its own README.](./FormSubmitButton/README.md)

## Form Status And Submit Field

Used in: most/all Forms.

_Form component._ A div that combines the form's Submit button, "busy" indicator, and status messages. The Submit button can be disabled if you just want to show the status messages, e.g. the form uses auto-save but you still want the busy indicator + status messages. [Has its own README.](./FormStatusAndSubmitField/README.md)

Not in the original Figma design (2026), so please feel free to revise this component's design if necessary.

## Loading Placeholder

Used in: Project Preferences Form.

_UI/styling component._ This is a semi-transparent "blocking" div that sits on top of another component (namely, the ProjectPreferencesForm's list of items) to indicate non-interaction during a "processing" or "busy" state.

## Pagination

Used in: Project Preferences Form.

_Form component._ Pagination for pages!

## Project Preferences Form

Used in: Email Settings page.

_Form._ This _paginated_ form allows users to view and edit their _individual_ Project email subscriptions (on/off).

## Settings Heading

Used in: all User Settings pages. (Account, Profile, Email)

_Content element._ A stylised h1 heading for every User Settings page.

## Talk Preference Form

Used in: Email Settings page.

_Form._ This form allows users to view and edit various Talk Preference settings, e.g. setting their "send me an email when I'm mentioned on Talk" preference to immediately, daily, weekly, or never.

### Dev Notes

Now that I think about it, I should have named this Talk PreferenceS Form. 😬

## User Media Form

Used in: Email Settings page.

_Form._ This form allows users to view and edit their User Media resources, notably either their User Avatar or Profile Header. This uses _file input,_ which converts the selected file into a resized image (on the client-side), and then allows that resized image to be uploaded.

### Dev Notes

Due to its complexity, this component probably needs its own README.md. 😬

## Zooniverse Email Preference Form

Used in: Email Settings page.

_Form._ This form allows users to view and edit their choices (yes/no) for their Zooniverse Email Preferences - usually "subscribe to general newsletter", "subscribe to beta newsletter", and "subscribe to NASA newsletter". Note that these preferences are tied to the User resource as true/false values.

In fact, this form is actually a _customisable_ selection of checkboxes grouped under a shared heading, and can be used to modify multiple true/false values in the User object.
