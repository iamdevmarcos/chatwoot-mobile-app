Pod::Spec.new do |s|
  s.name           = 'ComposerPaste'
  s.version        = '1.0.0'
  s.summary        = 'Imports pasted media into the conversation composer'
  s.homepage       = 'https://cria.chat'
  s.license        = 'MIT'
  s.author         = 'cria.chat'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.source_files   = 'ios/**/*.{h,m,mm,swift}'
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
