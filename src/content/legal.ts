export type LegalDocument = {
  title: string;
  description: string;
  sections: [string, string][];
};

export const documents: Record<string, LegalDocument> = {
  '/privacy': {
    title: 'Privacy Notice',
    description: 'How Xpert Autorentals handles information you provide through this website.',
    sections: [
      [
        'What you share',
        'We collect the information you choose to submit, such as your name, contact details, preferred contact method and message. For a vehicle enquiry we may also ask about the accident and your vehicle requirements. Please do not send financial details, medical records, identity documents or another person\u2019s information.',
      ],
      [
        'How we use your information',
        'We use these details to respond to your request, discuss your options and take any steps you ask for before an agreement. The form asks for your permission to contact you about this enquiry. You can withdraw that permission by contacting us. It is not consent to marketing.',
      ],
      [
        'Where your enquiry goes',
        'Your information is submitted to the website server for validation and delivery to the enquiry team. Our hosting, email or enquiry-management providers may process it to provide these services. The website does not use your answers to make automated decisions on liability or eligibility.',
      ],
      [
        'Site security',
        'The server uses limited technical data, such as the network address associated with a request, to help prevent spam and protect the website. The website does not use advertising trackers.',
      ],
      [
        'Retention and your rights',
        'Enquiry information should be kept only for as long as needed to respond, deal with follow-up questions and meet applicable obligations. You can ask us to confirm what we hold, correct it, delete it, restrict processing or provide a copy. You may also have rights to object or to data portability. You can raise a concern with the Information Commissioner\u2019s Office.',
      ],
      [
        'Contacting us',
        'Use the contact form for a privacy question or request. If you have an enquiry reference, include it in your message. We may need to confirm your identity before acting on your request.',
      ],
    ],
  },
  '/cookies': {
    title: 'Cookie Policy',
    description: 'Information about cookies, browser storage and tracking on this website.',
    sections: [
      [
        'Cookies and site features',
        'Cookies are small files a website may ask your browser to store. This website does not need to set cookies for you to read service information, search the FAQs or submit an enquiry.',
      ],
      [
        'Forms and browser storage',
        'Answers stay in the open form as you move between steps. The site does not write those answers to local browser storage. Your own browser may offer to remember previously entered contact details using its autofill feature.',
      ],
      [
        'Analytics and external links',
        'No advertising, profiling or analytics cookies are used by this site. If you follow an external link, the destination website has its own policies. You can manage cookies and autofill in your browser settings.',
      ],
    ],
  },
  '/terms': {
    title: 'Website Terms',
    description: 'The purpose of the Xpert Autorentals website and the terms for using it.',
    sections: [
      [
        'Using the site',
        'Use this website to read about our services and contact us about a genuine enquiry. Please provide accurate information, use your own contact details and do not disrupt the site or send unsolicited advertising.',
      ],
      [
        'Information, not an offer',
        'Our website provides general information. It does not give legal, financial or insurance advice. Sending an enquiry does not create a hire contract, file an insurance claim, secure a particular vehicle or confirm eligibility.',
      ],
      [
        'Images and availability',
        'Vehicle images illustrate the type of transport you can ask about. They are not live stock listings and do not promise any make, model, specification or availability. No vehicle manufacturer endorsement is implied.',
      ],
      [
        'Agreements and your rights',
        'An individual service may have its own terms and conditions. Review the proposed terms, charges and responsibilities before agreeing to anything. Nothing in these website terms limits your statutory rights.',
      ],
    ],
  },
  '/hire-and-claims': {
    title: 'Hire & Claims Information',
    description: 'Important points to consider before accepting a vehicle or discussing an accident claim.',
    sections: [
      [
        'Eligibility',
        'Circumstances differ. An enquiry is an opportunity to discuss what happened, whether you need a replacement and whether a suitable vehicle is available. It is not an acceptance of a claim.',
      ],
      [
        'Costs and obligations',
        'Before signing, ask about the hire period, rates, payment terms, insurance, excess, return arrangements and any responsibilities you may have if charges are disputed. Another party or insurer is not guaranteed to cover costs.',
      ],
      [
        'Insurance and reporting',
        'Follow the reporting requirements of your insurance policy and any applicable legal obligations. This website does not notify your insurer, determine fault, settle claims or provide legal advice.',
      ],
      [
        'Professional driving',
        'If you carry paying passengers, confirm that the vehicle, driver, licence, insurance and operator arrangements are appropriate for that work in your area before using a replacement.',
      ],
    ],
  },
};
