/* Trust material for the home page (components/home/Trust.tsx). Every entry is the client's own, exactly as supplied:
   nothing here is written, rounded or completed by us. A list left empty hides its group; with the four lists empty the
   section is not rendered at all. */

export interface Testimonial {
  /** the client's words, without quotation marks */
  readonly quote: string;
  readonly name: string;
  /** who they are to the work: a role, a company or the project */
  readonly detail?: string;
}

/** a certification or an insurance policy */
export interface Credential {
  /** the certification, or the kind of cover */
  readonly name: string;
  /** the body that issued it, or the insurer */
  readonly issuer: string;
  /** a number, a scope, a limit or a date, as printed on the document */
  readonly detail?: string;
}

export interface TeamMember {
  readonly name: string;
  readonly role: string;
  /** the photograph's path under public/img, without size or extension: <img>-480.webp and <img>-900.webp, portrait 4:5 */
  readonly img: string;
  readonly alt: string;
}

export const TESTIMONIALS: readonly Testimonial[] = [];
export const CERTIFICATIONS: readonly Credential[] = [];
export const INSURANCE: readonly Credential[] = [];
export const TEAM: readonly TeamMember[] = [];
